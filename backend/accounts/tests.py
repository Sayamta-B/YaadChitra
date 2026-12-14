from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

User = get_user_model()

REGISTER_URL = '/api/auth/register/'
LOGIN_URL = '/api/auth/login/'


class RegisterAndLoginTests(APITestCase):
    payload = {
        'username': 'jane',
        'email': 'jane@example.com',
        'password': 'password123',
        'first_name': 'Jane',
        'last_name': 'Doe',
        'phone_number': '1234567890',
    }

    def test_register_success_creates_user_with_hashed_password(self):
        response = self.client.post(REGISTER_URL, self.payload, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['username'], 'jane')
        self.assertNotIn('password', response.data)
        user = User.objects.get(username='jane')
        self.assertTrue(user.check_password('password123'))

    def test_register_duplicate_username_is_field_error(self):
        self.client.post(REGISTER_URL, self.payload, format='json')

        response = self.client.post(REGISTER_URL, self.payload, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertIn('username', response.data)

    def test_register_short_password_is_field_error(self):
        response = self.client.post(
            REGISTER_URL, {**self.payload, 'password': 'short'}, format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('password', response.data)
        self.assertFalse(User.objects.exists())

    def test_login_returns_token_pair(self):
        self.client.post(REGISTER_URL, self.payload, format='json')

        response = self.client.post(
            LOGIN_URL,
            {'username': 'jane', 'password': 'password123'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_login_wrong_password_is_401(self):
        self.client.post(REGISTER_URL, self.payload, format='json')

        response = self.client.post(
            LOGIN_URL,
            {'username': 'jane', 'password': 'wrong-password'},
            format='json',
        )

        self.assertEqual(response.status_code, 401)
