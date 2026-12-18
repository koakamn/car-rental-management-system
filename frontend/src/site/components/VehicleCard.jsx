import { formatUsd } from '../data/catalog';
import { Icon } from './Icon';

/**
 * Editorial vehicle gallery card displaying strictly real Spring Boot Vehicle fields:
 *   id, modelNumber, registrationNumber, availability
 * plus mapped studio photo and editable default dailyPrice hint.
 */
export function VehicleCard({ vehicle, index = 0, slotClass = '', onBook }) {
    const detailHref = `#/vehicles/${encodeURIComponent(vehicle.id)}`;
    const idxLabel = String(index + 1).padStart(2, '0');

    return (
        <article className={`do-car-card ${slotClass}`}>
            <a href={detailHref} className="do-car-media" aria-label={vehicle.modelNumber}>
                <img src={vehicle.image} alt={vehicle.modelNumber} loading="lazy" />
                <span className="do-car-index">{idxLabel}</span>
                <span className={`do-car-status ${vehicle.available ? 'avail' : 'rented'}`}>
                    {vehicle.available ? 'Available' : 'Rented'}
                </span>
            </a>

            <div className="do-car-meta">
                <div className="do-car-row">
                    <div>
                        <div className="do-car-plate">
                            {vehicle.tierLabel} · {vehicle.registrationNumber}
                        </div>
                        <h3 className="do-car-name">
                            <a href={detailHref}>{vehicle.modelNumber}</a>
                        </h3>
                    </div>

                    <div className="do-car-price">
                        {formatUsd(vehicle.suggestedPrice)}
                        <small>/day</small>
                    </div>
                </div>

                <div className="do-car-actions">
                    <span className="do-car-id-tag">DB #{vehicle.id}</span>
                    <button
                        type="button"
                        className="do-circle-btn"
                        onClick={() => onBook(vehicle)}
                        disabled={!vehicle.available}
                        title={vehicle.available ? 'Reserve this vehicle' : 'Currently rented'}
                        aria-label={
                            vehicle.available
                                ? `Reserve ${vehicle.modelNumber}`
                                : `${vehicle.modelNumber} is rented`
                        }
                    >
                        <Icon name="arrowRight" size={16} />
                    </button>
                </div>
            </div>
        </article>
    );
}
