
import axios from 'axios'

const client = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

function headers(userId) {
  return {
    headers: {
      'X-User-ID': userId,
    },
  }
}

export const api = {
  async getUsers() {
    const response = await client.get('/users')
    return response.data
  },

  async getDocuments(userId) {
    const response = await client.get(
      '/documents',
      headers(userId)
    )
    return response.data
  },

  async getDocument(userId, documentId) {
    const response = await client.get(
      `/documents/${documentId}`,
      headers(userId)
    )
    return response.data
  },

  async createDocument(userId, title) {
    const response = await client.post(
      '/documents',
      { title },
      headers(userId)
    )
    return response.data
  },

  async updateDocument(userId, documentId, data) {
    const response = await client.patch(
      `/documents/${documentId}`,
      data,
      headers(userId)
    )
    return response.data
  },

  async deleteDocument(userId, documentId) {
    const response = await client.delete(
      `/documents/${documentId}`,
      headers(userId)
    )
    return response.data
  },

  async importDocument(userId, file) {
    const formData = new FormData()
    formData.append('file', file)

    const response = await client.post(
      '/import',
      formData,
      headers(userId)
    )

    return response.data
  },

  async getShares(userId, documentId) {
    const response = await client.get(
      `/documents/${documentId}/shares`,
      headers(userId)
    )
    return response.data
  },

  async shareDocument(
    userId,
    documentId,
    recipientId,
    permission
  ) {
    const response = await client.post(
      `/documents/${documentId}/shares`,
      {
        user_id: recipientId,
        permission,
      },
      headers(userId)
    )
    return response.data
  },

  async revokeShare(userId, documentId, recipientId) {
    const response = await client.delete(
      `/documents/${documentId}/shares/${recipientId}`,
      headers(userId)
    )
    return response.data
  },
}

export function getErrorMessage(error) {
  const detail = error.response?.data?.detail

  if (typeof detail === 'string') {
    return detail
  }

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(', ')
  }

  return error.message || 'Something went wrong.'
}
