export const finitePages = ['classifications', 'correspondence', 'particles'] as const
export const finitePage = (id: string | undefined) => finitePages.find((page) => page === id)
