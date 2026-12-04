import { INITIAL_FREE_CREDITS, PROMO_2026_LABEL, REFERRAL_CREDITS } from '@/lib/promo';

// Presentation-only switch. Does not affect billing, data, domains or app limits.
export const LANDING_EXPERIMENT_ENABLED = true;

export const landingExperimentCopy = {
  title: 'Descubre si le gustas a alguien que te gusta',
  subtitle: 'Si os elegís mutuamente, os avisamos a ambos. Tus elecciones son privadas hasta que haya match.',
  choose: '¿Qué conexión buscas?',
};

export const landingCreditsCopy = {
  badge: PROMO_2026_LABEL,
  title: '100% gratis. Tus primeras 2 elecciones van por nuestra cuenta',
  intro: 'Los créditos son los puntos que usas dentro de ysilegustas. Durante el lanzamiento no se compran: empiezas con 4 y consigues más invitando amigos.',
  earnTitle: 'Cómo se cargan',
  earn: [
    { amount: `+${INITIAL_FREE_CREDITS}`, text: 'Al registrarte, de regalo.' },
    { amount: `+${REFERRAL_CREDITS}`, text: 'Por cada persona que se registre con tu invitación. Ella también recibe 1.' },
  ],
  spendTitle: 'Cómo se descargan',
  spend: [
    { amount: '0', text: 'Tus 2 primeras elecciones.' },
    { amount: '−1', text: 'Sustituir una elección por otra.' },
    { amount: '−3', text: 'Añadir un hueco extra, hasta un máximo de 5 elecciones activas.' },
    { amount: '0', text: 'Eliminar elecciones y recibir coincidencias.' },
  ],
  note: 'Sin tarjeta, sin pagos y sin renovaciones automáticas durante el Lanzamiento 2026.',
};
