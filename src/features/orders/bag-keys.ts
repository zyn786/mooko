/** localStorage: the bag of one table. */
export const bagKey = (tag: string) => `mooko:bag:${tag}`

/** sessionStorage: what was sent as one order, so the guest can change it if it isn't taken. */
export const sentBagKey = (orderId: string) => `mooko:sent:${orderId}`
