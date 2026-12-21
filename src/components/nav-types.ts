export type NavLink = { label: string; href: string; note?: string };
export type NavMenu = { label: string; href: string; wide?: boolean; columns: { heading: string; links: NavLink[] }[] };
