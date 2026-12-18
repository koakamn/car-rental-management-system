import { colorsFor, initials } from '../utils/format';

export function Avatar({ name }) {
    const [a, b] = colorsFor(name);
    return (
        <div
            className="avatar"
            style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
        >
            {initials(name)}
        </div>
    );
}

export function PersonCell({ name, subtitle }) {
    return (
        <div className="person">
            <Avatar name={name} />
            <div>
                <div className="person-name">{name}</div>
                {subtitle && <div className="person-sub">{subtitle}</div>}
            </div>
        </div>
    );
}

export function LicensePlate({ number }) {
    return (
        <span className="euro-plate">
            <span className="euro-plate-band">RU</span>
            <span className="euro-plate-num">{number}</span>
        </span>
    );
}

export function VehicleBadge({ availability }) {
    return availability === 'AVAILABLE' ? (
        <span className="badge badge-green">В наличии</span>
    ) : (
        <span className="badge badge-amber">На выезде</span>
    );
}

export function BookingStatusBadge({ status }) {
    if (status === 'ACTIVE') return <span className="badge badge-blue">В прокате</span>;
    if (status === 'COMPLETED') return <span className="badge badge-green">Завершён</span>;
    if (status === 'CANCELLED') return <span className="badge badge-red">Отменён</span>;
    return <span className="badge badge-gray">{status}</span>;
}

export function UserStatusBadge({ status }) {
    return status === 'ACTIVE' ? (
        <span className="badge badge-green">Активен</span>
    ) : (
        <span className="badge badge-gray">Неактивен</span>
    );
}

export function DriverOptionBadge({ option }) {
    return option === 'WITH_DRIVER' ? (
        <span className="badge badge-orange">С шофёром</span>
    ) : (
        <span className="badge badge-gray">Без водителя</span>
    );
}
