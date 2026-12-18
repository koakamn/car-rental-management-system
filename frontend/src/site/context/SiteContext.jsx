import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { API, onApiStatusChange } from '../../api/client';
import { DRIVER_DAILY_RATE } from '../../utils/format';
import { formatUsd, presentVehicle } from '../data/catalog';

const SiteContext = createContext(null);

export function SiteProvider({ children }) {
    const [apiOnline, setApiOnline] = useState(null);
    const [fleet, setFleet] = useState({ status: 'loading', vehicles: [], error: null });
    const [bookings, setBookings] = useState({ status: 'loading', items: [], error: null });
    const [drivers, setDrivers] = useState({ status: 'loading', items: [], error: null });
    const [driverDailyRate, setDriverDailyRate] = useState(DRIVER_DAILY_RATE);
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        onApiStatusChange(setApiOnline);
        return () => onApiStatusChange(null);
    }, []);

    const reloadFleet = useCallback(() => {
        setFleet((f) => ({
            ...f,
            status: f.vehicles.length ? 'refreshing' : 'loading',
            error: null,
        }));
        return API.vehicles
            .list()
            .then((list) => {
                const vehicles = Array.isArray(list) ? list.map((v, i) => presentVehicle(v, i)) : [];
                setFleet({ status: 'ready', vehicles, error: null });
                setRevision((r) => r + 1);
                return vehicles;
            })
            .catch((err) => {
                setFleet({ status: 'error', vehicles: [], error: err.message });
                return [];
            });
    }, []);

    const reloadBookings = useCallback(() => {
        setBookings((b) => ({
            ...b,
            status: b.items.length ? 'refreshing' : 'loading',
            error: null,
        }));
        return API.bookings
            .list()
            .then((list) => {
                const items = Array.isArray(list)
                    ? [...list].sort((a, b) => Number(b.id) - Number(a.id))
                    : [];
                setBookings({ status: 'ready', items, error: null });
                return items;
            })
            .catch((err) => {
                setBookings({ status: 'error', items: [], error: err.message });
                return [];
            });
    }, []);

    const reloadDrivers = useCallback(() => {
        setDrivers((d) => ({ ...d, status: 'loading', error: null }));
        const feeReq = API.drivers
            .fee(1)
            .then((fee) => {
                if (typeof fee === 'number' && fee >= 0) setDriverDailyRate(fee);
            })
            .catch(() => {});

        return Promise.all([API.drivers.list(), feeReq])
            .then(([list]) => {
                const items = Array.isArray(list) ? list : [];
                setDrivers({ status: 'ready', items, error: null });
                return items;
            })
            .catch((err) => {
                setDrivers({ status: 'error', items: [], error: err.message });
                return [];
            });
    }, []);

    const reloadAll = useCallback(() => {
        return Promise.all([reloadFleet(), reloadBookings(), reloadDrivers()]).then((res) => {
            setRevision((r) => r + 1);
            return res;
        });
    }, [reloadFleet, reloadBookings, reloadDrivers]);

    useEffect(() => {
        reloadAll();
    }, [reloadAll]);

    const value = useMemo(
        () => ({
            apiOnline,
            fleet,
            bookings,
            drivers,
            driverDailyRate,
            revision,
            reloadFleet,
            reloadBookings,
            reloadDrivers,
            reloadAll,
            formatUsd,
        }),
        [
            apiOnline,
            fleet,
            bookings,
            drivers,
            driverDailyRate,
            revision,
            reloadFleet,
            reloadBookings,
            reloadDrivers,
            reloadAll,
        ]
    );

    return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
