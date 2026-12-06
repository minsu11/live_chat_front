import api from '@/plugins/axios.js';

function unwrapApiResponse(response) {
    const raw = response?.data ?? response;

    if (raw?.uuid) {
        return raw;
    }

    if (raw?.data?.uuid) {
        return raw.data;
    }

    return raw?.data ?? raw;
}

export async function getUserProfileByUuid(userUuid) {
    const response = await api.get(`/v1/users/profile/${userUuid}`, {
        withCredentials: true
    });

    return unwrapApiResponse(response);
}