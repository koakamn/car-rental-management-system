import { useEffect, useState } from 'react';
import { AdminApp } from './admin/AdminApp';
import { SiteApp } from './site/SiteApp';

const isAdminHash = () => /^#\/?admin(\/|$)/.test(window.location.hash);

/** Root router: the public DRIVEON website lives at #/..., the staff portal at #/admin/... */
export function App() {
    const [admin, setAdmin] = useState(isAdminHash);

    useEffect(() => {
        const onHash = () => setAdmin(isAdminHash());
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []);

    return admin ? <AdminApp /> : <SiteApp />;
}
