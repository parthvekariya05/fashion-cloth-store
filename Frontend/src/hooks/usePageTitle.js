import { useEffect } from 'react';

// sets the browser tab title, for example "Log in | Fashion Cloth Store"
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Fashion Cloth Store` : 'Fashion Cloth Store';
  }, [title]);
}
