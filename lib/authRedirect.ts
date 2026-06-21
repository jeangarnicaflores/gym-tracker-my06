import * as Linking from 'expo-linking';
import { supabase } from '@/lib/supabase';

type AuthCallbackParams = {
  access_token?: string;
  refresh_token?: string;
  code?: string;
  type?: string;
};

const parseSearchParams = (value: string) => {
  const normalizedValue =
    value.startsWith('?') || value.startsWith('#') ? value.slice(1) : value;

  return Object.fromEntries(new URLSearchParams(normalizedValue).entries());
};

export const getAuthRedirectUrl = (path: string) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return Linking.createURL(normalizedPath);
};

export const parseAuthCallbackParams = (url: string): AuthCallbackParams => {
  const [urlWithoutHash, hashFragment = ''] = url.split('#');
  const queryFragment = urlWithoutHash.includes('?')
    ? urlWithoutHash.split('?')[1] ?? ''
    : '';

  return {
    ...parseSearchParams(queryFragment),
    ...parseSearchParams(hashFragment),
  };
};

export const hydrateSessionFromUrl = async (url: string) => {
  const params = parseAuthCallbackParams(url);

  if (params.code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(
      params.code
    );

    if (error) {
      throw error;
    }

    return {
      type: params.type ?? null,
      session: data.session,
    };
  }

  if (params.access_token && params.refresh_token) {
    const { data, error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });

    if (error) {
      throw error;
    }

    return {
      type: params.type ?? null,
      session: data.session,
    };
  }

  return {
    type: params.type ?? null,
    session: null,
  };
};
