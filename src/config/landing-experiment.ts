// Presentation-only switch. Does not affect billing, data, domains or app limits.
export const LANDING_EXPERIMENT_ENABLED = true;

export const landingExperimentCopy = {
  title: 'Descubre si le gustas a alguien que te gusta',
  subtitle: 'Si os elegís mutuamente, os avisamos a ambos. Tus elecciones son privadas hasta que haya match.',
  choose: '¿Qué conexión buscas?',
};
// Promoción 2026: credits are earned and spent without money.
export const landingCreditsCopy = {
  badge: 'Promoción 2026',
  title: 'Todo gratis. Los créditos no cuestan dinero',
  intro: 'Los créditos son los puntos que usas dentro de ysilegustas. Durante la Promoción 2026 no se compran: los recibes gratis y solo se gastan cuando cambias una elección.',
  earnTitle: 'Cómo se cargan',
  earn: [
    { amount: '+4', text: 'Al registrarte, de regalo.' },
    { amount: '+1', text: 'Por cada persona que se registre con tu invitación. Ella también recibe 1.' },
    { amount: '5', text: 'Recarga gratis con un botón: si te quedan menos de 3 créditos, tu saldo vuelve a 5.' },
  ],
  spendTitle: 'Cómo se descargan',
  spend: [
    { amount: '0', text: 'Tus 2 primeras elecciones.' },
    { amount: '−1', text: 'Cambiar una elección y eliminar la anterior.' },
    { amount: '−3', text: 'Cambiar una elección y conservar la anterior (hasta 5 conservadas).' },
    { amount: '0', text: 'Eliminar elecciones y recibir coincidencias.' },
  ],
  note: 'No pedimos tarjeta ni hacemos ningún cobro. Cada elección dura 90 días. A partir de 2027, mantener tus elecciones puede empezar a costar dinero.',
};
