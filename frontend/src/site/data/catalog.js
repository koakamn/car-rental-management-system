/*
 * DRIVEON — Backend-faithful presentation helpers.
 *
 * The Spring Boot Vehicle entity stores strictly:
 *   { id, registrationNumber, modelNumber, availability: "AVAILABLE" | "NON_AVAILABLE" }
 *
 * We never fabricate fake vehicles, seats, bags, transmission, or locations.
 * We only map real DB vehicles to studio photography and an editable default dailyPrice
 * (which POST /api/bookings requires as an integer request parameter).
 */

export const IMAGES = {
    hero: '/images/hero-porsche.jpg',
    interlude: '/images/interlude-road.jpg',
    sport: '/images/studio-sport.jpg',
    sedan: '/images/studio-sedan.jpg',
    luxury: '/images/studio-luxury.jpg',
    touring: '/images/studio-touring.jpg',
};

const STUDIO_PROFILES = [
    {
        key: 'sport',
        tierLabel: 'PERFORMANCE',
        image: IMAGES.sport,
        suggestedPrice: 240,
        re: /(porsche|911|gt|coupe|sport|ferrari|lamborghini|amg|m[2345]\b|corvette|supra|mustang|camaro|roadster|cabrio)/i,
    },
    {
        key: 'sedan',
        tierLabel: 'SPORT SEDAN',
        image: IMAGES.sedan,
        suggestedPrice: 110,
        re: /(bmw|3 ?series|5 ?series|audi|a[3456]\b|jaguar|alfa|volvo|accord|mazda)/i,
    },
    {
        key: 'luxury',
        tierLabel: 'EXECUTIVE',
        image: IMAGES.luxury,
        suggestedPrice: 145,
        re: /(mercedes|benz|e-?class|s-?class|c-?class|maybach|lexus|genesis|bentley|rolls|panamera|taycan|tesla)/i,
    },
    {
        key: 'touring',
        tierLabel: 'TOURING',
        image: IMAGES.touring,
        suggestedPrice: 75,
        re: /(toyota|camry|corolla|hyundai|sonata|elantra|tucson|kia|k5|honda|civic|suv|rav4|cr-?v|vw|passat|golf|jetta)/i,
    },
];

export function presentVehicle(v, index = 0) {
    const model = String(v.modelNumber || '').trim();
    const matched = STUDIO_PROFILES.find((p) => p.re.test(model));
    const fallbackIndex = Math.abs(Number(v.id) || index) % STUDIO_PROFILES.length;
    const profile = matched || STUDIO_PROFILES[fallbackIndex];

    return {
        id: v.id,
        modelNumber: v.modelNumber,
        registrationNumber: v.registrationNumber,
        availability: v.availability,
        available: v.availability === 'AVAILABLE',
        tierLabel: profile.tierLabel,
        image: profile.image,
        suggestedPrice: profile.suggestedPrice,
        raw: v,
    };
}

export function formatUsd(amount, { decimals } = {}) {
    const num = Number(amount || 0);
    const resolvedDecimals =
        decimals !== undefined ? decimals : Number.isInteger(num) ? 0 : 2;
    return (
        '$' +
        num.toLocaleString('en-US', {
            minimumFractionDigits: resolvedDecimals,
            maximumFractionDigits: resolvedDecimals,
        })
    );
}
