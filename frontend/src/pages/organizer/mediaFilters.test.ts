import { describe, expect, it } from 'vitest'
import type { Upload } from '../../types/upload'
import {
  countUploadsByStatus,
  filterUploadsByStatus,
} from './mediaFilters'

function makeUpload(overrides: Partial<Upload> = {}): Upload {
  return {
    id: 1,
    name: 'photo.jpg',
    file: '/media/uploads/photo.jpg',
    caption: '',
    upload_type: 'image',
    file_size: 1024,
    status: 'approved',
    is_deleted: false,
    created_at: '2026-12-20T12:00:00Z',
    ...overrides,
  }
}

const uploads = [
  makeUpload({ id: 1, status: 'approved' }),
  makeUpload({ id: 2, status: 'pending' }),
  makeUpload({ id: 3, status: 'rejected' }),
  makeUpload({ id: 4, status: 'pending' }),
]

describe('filterUploadsByStatus', () => {
  it('returns everything for the all filter', () => {
    expect(filterUploadsByStatus(uploads, 'all')).toHaveLength(4)
  })

  it('keeps only uploads with the requested status', () => {
    expect(
      filterUploadsByStatus(uploads, 'pending').map((upload) => upload.id),
    ).toEqual([2, 4])
    expect(filterUploadsByStatus(uploads, 'approved')).toHaveLength(1)
    expect(filterUploadsByStatus([], 'rejected')).toEqual([])
  })
})

describe('countUploadsByStatus', () => {
  it('counts per status with all as the total', () => {
    expect(countUploadsByStatus(uploads)).toEqual({
      all: 4,
      pending: 2,
      approved: 1,
      rejected: 1,
    })
  })

  it('returns zeros for an empty list', () => {
    expect(countUploadsByStatus([])).toEqual({
      all: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
    })
  })
})
