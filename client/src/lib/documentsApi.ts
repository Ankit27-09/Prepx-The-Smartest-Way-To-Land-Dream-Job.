/**
 * Documents API client for collaborative notes feature
 */

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

export interface DocumentMeta {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
}

// Create axios instance with auth
const api = axios.create({
    baseURL: `${API_BASE_URL}/api/documents`,
    withCredentials: true,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const documentsApi = {
    /**
     * Get all documents for the current user
     */
    async getAll(): Promise<DocumentMeta[]> {
        const response = await api.get<DocumentMeta[]>('/');
        return response.data;
    },

    /**
     * Get document metadata by name
     */
    async getByName(name: string): Promise<DocumentMeta> {
        const response = await api.get<DocumentMeta>(`/${encodeURIComponent(name)}`);
        return response.data;
    },

    /**
     * Delete a document by name
     */
    async delete(name: string): Promise<void> {
        await api.delete(`/${encodeURIComponent(name)}`);
    },
};

export default documentsApi;
