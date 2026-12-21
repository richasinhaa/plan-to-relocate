export type NavLink = { label: string; href: string; note?: string };
export type NavMenu = { label: string; href: string; columns: { heading: string; links: NavLink[] }[] };
