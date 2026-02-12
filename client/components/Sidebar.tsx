"use client";

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation';
import { cn } from "@/lib/utils";
import { useAuth } from '@/context/AuthContext'

import { navItems } from "@/constants";

const Sidebar = () => {
  const pathname = usePathname();
  const { user } = useAuth();

  // Debug: Log user data
  console.log("User data in Sidebar:", user);
  
  return (
    <aside className="sidebar">
        {/* Logos for larger screens */}
        <Link href="/">
            <Image
                src="/assets/icons/logo.svg"
                alt="logo"
                width={160}
                height={50}
                className="hidden h-auto lg:block"
            />

            {/* Logo for smaller screens */}
            <Image
                src="/assets/icons/logo-brand.svg"
                alt="logo"
                width={52}
                height={52}
                className="lg:hidden"
            />
        </Link>

        <nav className="sidebar-nav">
            <ul className="flex flex-1 flex-col gap-6">
            {navItems.map(({ url, name, icon }) => (
            <Link key={name} href={url} className="lg:w-full">
              <li
                className={cn(
                  "sidebar-nav-item",
                  pathname === url && "shad-active",
                )}
              >
                <Image
                  src={icon}
                  alt={name}
                  width={24}
                  height={24}
                  className={cn(
                    "nav-icon",
                    pathname === url && "nav-icon-active",
                  )}
                />
                <p className="hidden lg:block">{name}</p>
              </li>
            </Link>
          ))}
        </ul>
      </nav>

      {/* User info & logout at bottom */}
      <div className="space-y-3">
        {/* User Info */}
        <div className="sidebar-user-info">
          <div className="sidebar-user-avatar bg-brand flex-center text-white font-semibold">
            {user?.first_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="hidden lg:block">
            <p className="subtitle-2 text-light-100">
              {user?.first_name && user?.last_name 
                ? `${user.first_name} ${user.last_name}` 
                : user?.first_name || 'User'}
            </p>
            <p className="caption text-light-200">{user?.email}</p>
          </div>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar