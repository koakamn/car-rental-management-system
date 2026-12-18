import { useEffect, useState } from 'react';

/*
 * Minimal hash router for the DRIVEON public site (real backend views only):
 *   #/                     Editorial Home
 *   #/vehicles             Full live vehicle fleet (GET /api/vehicles)
 *   #/vehicles/:id         Live vehicle detail (GET /api/vehicles/{id} & /availability)
 *   #/bookings             Live bookings manager (GET /api/bookings + complete/cancel)
 *   #/admin/...            Staff management portal (handled by App.jsx)
 */
export function parseSiteHash(hash = window.location.hash) {
    const raw = hash.replace(/^#\/?/, '');
    const [path, qs = ''] = raw.split('?');
    const parts = path.split('/').filter(Boolean);
    return { parts, params: Object.fromEntries(new URLSearchParams(qs)) };
}

export function useHashRoute() {
    const [route, setRoute] = useState(() => parseSiteHash());
    useEffect(() => {
        const onChange = () => setRoute(parseSiteHash());
        window.addEventListener('hashchange', onChange);
        return () => window.removeEventListener('hashchange', onChange);
    }, []);
    return route;
}

export function go(path, params) {
    const qs = params
        ? new URLSearchParams(
              Object.entries(params).filter(([, v]) => v !== '' && v != null)
          ).toString()
        : '';
    window.location.hash = `#/${path}${qs ? '?' + qs : ''}`;
}
