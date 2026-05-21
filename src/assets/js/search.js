// src/assets/js/search.js
import api from '@/plugins/axios.js';

let controller;

function unwrapApiResponse(response) {
  const raw = response?.data ?? response;

  // axios interceptor가 이미 data만 반환하는 경우
  if (raw?.uuid) {
    return raw;
  }

  // ApiResponse<T> 형태: { status, message, data }
  if (raw?.data?.uuid) {
    return raw.data;
  }

  // 배열 응답 방어
  if (Array.isArray(raw)) {
    return raw;
  }

  if (Array.isArray(raw?.data)) {
    return raw.data;
  }

  return null;
}

export async function searchUserByKeyword({ keyword }) {
  if (controller) {
    controller.abort();
  }

  controller = new AbortController();

  try {
    const normalizedKeyword = String(keyword ?? '').trim();

    const response = await api.post(
        '/v1/search/users',
        {
          keyword: normalizedKeyword
        },
        {
          signal: controller.signal,
          withCredentials: true
        }
    );

    const payload = unwrapApiResponse(response);

    if (!payload) {
      return [];
    }

    if (Array.isArray(payload)) {
      return payload;
    }

    return [payload];
  } finally {
    controller = null;
  }
}