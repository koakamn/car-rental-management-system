let statusListener = null;

export function onApiStatusChange(fn) {
    statusListener = fn;
}

function notifyStatus(online) {
    if (statusListener) statusListener(online);
}

export async function request(method, path, params) {
    const query = new URLSearchParams();
    if (params) {
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') query.append(k, v);
        });
    }
    const qs = query.toString();
    let res;
    try {
        res = await fetch(`/api${path}${qs ? '?' + qs : ''}`, {
            method,
            headers: { Accept: 'application/json' },
        });
    } catch {
        notifyStatus(false);
        throw new Error('Backend API unavailable. Ensure Spring Boot is running on port 8080.');
    }
    notifyStatus(true);

    const text = await res.text();
    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = text;
        }
    }
    if (!res.ok) {
        let msg =
            (data && typeof data === 'object' && (data.detail || data.message || data.error)) ||
            (typeof data === 'string' && data.length < 300 ? data : '') ||
            `HTTP ${res.status}`;
        if (typeof msg === 'string' && msg.includes('Could not commit JPA transaction')) {
            msg = 'Validation error on server: check email format, required fields, and field lengths.';
        }
        throw new Error(msg);
    }
    return data;
}

export const API = {
    vehicles: {
        list: () => request('GET', '/vehicles'),
        get: (id) => request('GET', `/vehicles/${id}`),
        availability: (id) => request('GET', `/vehicles/${id}/availability`),
        create: (p) => request('POST', '/vehicles', p),
        update: (id, p) => request('PUT', `/vehicles/${id}`, p),
        remove: (id) => request('DELETE', `/vehicles/${id}`),
    },
    bookings: {
        list: () => request('GET', '/bookings'),
        get: (id) => request('GET', `/bookings/${id}`),
        create: (p) => request('POST', '/bookings', p),
        cancel: (id) => request('PATCH', `/bookings/${id}/cancel`),
        complete: (id) => request('PATCH', `/bookings/${id}/complete`),
    },
    users: {
        list: () => request('GET', '/users'),
        get: (id) => request('GET', `/users/${id}`),
        availability: (id) => request('GET', `/users/${id}/availability`),
        create: (p) => request('POST', '/users', p),
        update: (id, p) => request('PUT', `/users/${id}`, p),
    },
    drivers: {
        list: () => request('GET', '/drivers'),
        get: (id) => request('GET', `/drivers/${id}`),
        availability: (id) => request('GET', `/drivers/${id}/availability`),
        fee: (rentalDays) => request('GET', '/drivers/fee', { rentalDays }),
        create: (p) => request('POST', '/drivers', p),
        update: (id, p) => request('PUT', `/drivers/${id}`, p),
        remove: (id) => request('DELETE', `/drivers/${id}`),
    },
    employees: {
        list: () => request('GET', '/employees'),
        get: (id) => request('GET', `/employees/${id}`),
        create: (p) => request('POST', '/employees', p),
        update: (id, p) => request('PUT', `/employees/${id}`, p),
        remove: (id) => request('DELETE', `/employees/${id}`),
        assignDriver: (driverId, bookingId) =>
            request('PATCH', '/employees/assignDriver', { driverId, bookingId }),
    },
    admins: {
        list: () => request('GET', '/admins'),
        get: (id) => request('GET', `/admins/${id}`),
        create: (p) => request('POST', '/admins', p),
        update: (id, p) => request('PUT', `/admins/${id}`, p),
        remove: (id) => request('DELETE', `/admins/${id}`),
    },
};
