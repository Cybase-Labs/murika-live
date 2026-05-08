import axios from 'axios'
import { getAuthToken } from './auth'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

// Types
export interface Category {
  id: string
  name: string
  description: string
  iconFileId?: string
  parentId?: string
  children?: Category[]
}

export interface CreateCategoryData {
  name: string
  description: string
  iconFileId?: string
  parentId?: string
}

export interface FileUploadResponse {
  id: string
  filename: string
  fileSize: number
  mimeType: string
  url: string
}

/**
 * Get all resource categories
 */
export const getAllCategories = async (): Promise<Category[]> => {
  try {
    const token = getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/resource-categories/all`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    return response.data?.data || response.data || []
  } catch (error) {
    console.error('Failed to fetch categories:', error)
    throw error
  }
}

/**
 * Create a new resource category
 */
export const createCategory = async (data: CreateCategoryData): Promise<Category> => {
  try {
    const token = getAuthToken()
    const response = await axios.post(
      `${API_BASE_URL}/v1/resource-categories/`,
      data,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    )
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to create category:', error)
    throw error
  }
}

/**
 * Update a resource category
 */
export const updateCategory = async (
  id: string,
  data: Partial<CreateCategoryData>
): Promise<Category> => {
  try {
    const token = getAuthToken()
    const response = await axios.put(
      `${API_BASE_URL}/v1/resource-categories/${id}`,
      data,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    )
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to update category:', error)
    throw error
  }
}

/**
 * Delete a resource category
 */
export const deleteCategory = async (id: string): Promise<void> => {
  try {
    const token = getAuthToken()
    await axios.put(`${API_BASE_URL}/v1/resource-categories/delete/${id}`, null, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
  } catch (error) {
    console.error('Failed to delete category:', error)
    throw error
  }
}

/**
 * Get a single resource category by ID
 */
export const getCategoryById = async (id: string): Promise<Category> => {
  try {
    const token = getAuthToken()
    const response = await axios.get(`${API_BASE_URL}/v1/resource-categories/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to fetch category:', error)
    throw error
  }
}

/**
 * Upload a file (for category icon)
 */
export const uploadFile = async (file: File): Promise<FileUploadResponse> => {
  try {
    const token = getAuthToken()
    const formData = new FormData()
    formData.append('file', file)
    formData.append('fileType', "other")

    const response = await axios.post(
      `${API_BASE_URL}/v1/files/upload`,
      formData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return response.data?.data || response.data
  } catch (error) {
    console.error('Failed to upload file:', error)
    throw error
  }
}