"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import {
  CloseButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  Popover,
  PopoverBackdrop,
  PopoverButton,
  PopoverPanel,
} from "@headlessui/react";
import { FiChevronDown, FiMenu, FiUser } from "react-icons/fi";
import { useGetCurrentUserQuery } from "@/store/autorentApi";
import { useStaffConversationList } from "@/hooks/useStaffSupport";
import { BrandLockup } from "@/app/components/BrandMark";
import LogoutButton from "./LogoutButton";
import {
  PROFILE_HREF,
  SUPPORT_ROLES,
  activeModuleId,
  isCurrentPage,
  modulePages,
  visibleNav,
  type StaffModule,
} from "./staffNav";

const moduleClass = (active: boolean) =>
  clsx(
    "relative flex h-full items-center gap-1.5 px-3 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:text-fg focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky",
    active
      ? "text-fg after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-sky"
      : "text-muted hover:text-fg data-[open]:text-fg",
  );

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-bad px-1 text-[11px] font-bold text-page">
      {count}
    </span>
  );
}

type PageLinkProps = { href: string; label: string; description: string; pathname: string; badge?: number };

function PageLink({ href, label, description, pathname, badge = 0 }: PageLinkProps) {
  const current = isCurrentPage(pathname, href);
  return (
    <CloseButton
      as={Link}
      href={href}
      aria-current={current ? "page" : undefined}
      className={clsx("block rounded-lg px-3 py-2 transition-colors focus:outline-none focus-visible:bg-s2", current ? "bg-s3" : "hover:bg-s2")}
    >
      <span className="flex items-center gap-2 text-[13px] font-semibold text-fg">
        {label}
        <Badge count={badge} />
      </span>
      <span className="block text-[11.5px] text-muted">{description}</span>
    </CloseButton>
  );
}

const sectionLabel = "mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-muted";
const backdrop = "fixed inset-x-0 bottom-0 top-[52px] z-30 bg-black/35";
const panel = "border border-t-0 border-line bg-s1 shadow-2xl shadow-black/40 rounded-b-[10px]";

function ModuleMenu({ module, active, pathname, badge }: { module: StaffModule; active: boolean; pathname: string; badge: number }) {
  return (
    <Popover className="relative h-full">
      <PopoverButton className={moduleClass(active)}>
        {module.label}
        <Badge count={badge} />
        <FiChevronDown className="text-xs" aria-hidden />
      </PopoverButton>
      <PopoverBackdrop className={backdrop} />
      <PopoverPanel className={clsx(panel, "absolute left-0 top-full z-40 flex gap-2 p-3")}>
        {module.sections.map((section) => (
          <div key={section.label} className="w-64">
            <p className={sectionLabel}>{section.label}</p>
            {section.pages.map((page) => (
              <PageLink key={page.href} {...page} pathname={pathname} />
            ))}
          </div>
        ))}
      </PopoverPanel>
    </Popover>
  );
}

// Portalo viršutinė juosta. Moduliai ir puslapiai – staffNav.ts.
export default function StaffTopBar() {
  const pathname = usePathname() ?? "";
  const { data: me } = useGetCurrentUserQuery();
  const canSupport = me !== undefined && SUPPORT_ROLES.has(me.pareigos);
  // Tas pats sąrašas kaip /support puslapyje: atsinaujina kas 20s ir po kiekvieno veiksmo pokalbyje.
  // Nepavykus atnaujinti skaičius paslepiamas (ne paliekamas senas) ir nekelia bendro „Dalis duomenų neįkelta“ pranešimo.
  const { conversations, loadError } = useStaffConversationList("needs_reply", canSupport);
  const waitingCount = loadError ? 0 : conversations.length;
  const nav = visibleNav(me?.pareigos);
  const activeId = activeModuleId(pathname, nav);
  const badgeFor = (module: StaffModule) => (module.id === "support" ? waitingCount : 0);

  return (
    <header className="sticky top-0 z-40 flex h-[52px] items-center gap-4 border-b border-line bg-s1 px-4">
      <Link href="/dashboard" className="shrink-0" aria-label="AutoRent – Šiandien">
        <BrandLockup light="orange" size={17} />
      </Link>

      <nav aria-label="Portalo moduliai" className="hidden h-full min-[1100px]:flex">
        {nav.map((module) => {
          const pages = modulePages(module);
          const active = module.id === activeId;
          if (pages.length > 1) {
            return <ModuleMenu key={module.id} module={module} active={active} pathname={pathname} badge={badgeFor(module)} />;
          }
          return (
            <Link key={module.id} href={pages[0].href} aria-current={active ? "page" : undefined} className={moduleClass(active)}>
              {module.label}
              <Badge count={badgeFor(module)} />
            </Link>
          );
        })}
      </nav>

      {/* Siaurame lange tie patys moduliai – vienu sąrašu. */}
      <Popover className="h-full min-[1100px]:hidden">
        <PopoverButton className={moduleClass(false)}>
          <FiMenu className="text-base" aria-hidden />
          Meniu
        </PopoverButton>
        <PopoverBackdrop className={backdrop} />
        <PopoverPanel className={clsx(panel, "fixed inset-x-0 top-[52px] z-40 max-h-[calc(100vh-52px)] overflow-y-auto rounded-t-none border-x-0 p-3")}>
          <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
            {nav.map((module) => {
              const pages = modulePages(module);
              // Vieno puslapio modulis – tiesiog punktas su modulio pavadinimu, kaip plačioje juostoje.
              if (pages.length === 1) {
                return <PageLink key={module.id} {...pages[0]} label={module.label} badge={badgeFor(module)} pathname={pathname} />;
              }
              return (
                <div key={module.id} className="py-2">
                  <p className={sectionLabel}>{module.label}</p>
                  {pages.map((page) => (
                    <PageLink key={page.href} {...page} pathname={pathname} />
                  ))}
                </div>
              );
            })}
          </div>
        </PopoverPanel>
      </Popover>

      <Menu as="div" className="relative ml-auto">
        <MenuButton
          aria-label="Paskyros meniu"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-s3 text-sm font-bold text-fg ring-1 ring-line-strong transition hover:ring-sky focus:outline-none focus-visible:ring-sky"
        >
          {me?.vardas?.charAt(0).toUpperCase() ?? <FiUser aria-hidden />}
        </MenuButton>
        <MenuItems
          anchor="bottom end"
          className="z-50 mt-2 w-56 rounded-xl border border-line bg-s1 p-1.5 shadow-2xl shadow-black/40 focus:outline-none"
        >
          {me && (
            <div className="px-3 py-2">
              <p className="truncate text-sm font-semibold text-fg">{me.vardas} {me.pavarde}</p>
              <p className="truncate text-xs text-muted">{me.pareigos}</p>
            </div>
          )}
          <MenuItem>
            <Link
              href={PROFILE_HREF}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted data-[focus]:bg-s2 data-[focus]:text-fg"
            >
              <FiUser className="text-base text-dim" aria-hidden />
              Profilis
            </Link>
          </MenuItem>
          <MenuItem>
            <LogoutButton />
          </MenuItem>
        </MenuItems>
      </Menu>
    </header>
  );
}
