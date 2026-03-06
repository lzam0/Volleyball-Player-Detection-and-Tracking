"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { navItems } from "@/constants";
import FileUploader from "@/components/features/FileUploader";

const MobileNavigation = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [showUploader, setShowUploader] = useState(false);
    const pathname = usePathname();
    const { user } = useAuth();

    return (
        <div className="sm:hidden">
            {/* Burger Button */}
            <button
                onClick={() => setIsOpen(true)}
                className="p-2 rounded-md text-light-100 hover:bg-light-400/10 transition"
                aria-label="Open menu"
            >
                <Image
                    src="/assets/icons/menu.svg"
                    alt="menu"
                    width={24}
                    height={24}
                />
            </button>

            {/* Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Drawer */}
            <div
                className={cn(
                    "fixed top-0 left-0 z-50 h-full w-64 bg-white shadow-xl flex flex-col transition-transform duration-300",
                    isOpen ? "translate-x-0" : "-translate-x-full"
                )}
            >
                {/* Close Button */}
                <div className="flex justify-end p-4">
                    <button
                        onClick={() => setIsOpen(false)}
                        className="p-2 rounded-md hover:bg-light-400/10 transition"
                        aria-label="Close menu"
                    >
                        <Image
                            src="/assets/icons/close.svg"
                            alt="close"
                            width={20}
                            height={20}
                        />
                    </button>
                </div>

                {/* Nav Items */}
                <nav className="flex-1 px-4 flex flex-col gap-6">
                    {/* Upload Button — top of nav */}
                    <button
                        onClick={() => {
                            setShowUploader(true); // OPEN modal
                            setIsOpen(false); // CLOSE nav drawer
                        }}
                        className="sidebar-nav-item w-full bg-brand hover:bg-brand/90 text-white transition rounded-xl flex items-center gap-2 px-4 py-2"
                    >
                        <Image
                            src="/assets/icons/upload.svg"
                            alt="upload"
                            width={24}
                            height={24}
                            className="invert"
                        />
                        <p>Upload</p>
                    </button>

                    {/* Nav Links */}
                    <ul className="flex flex-col gap-4">
                        {navItems.map(({ url, name, icon }) => (
                            <Link key={name} href={url} onClick={() => setIsOpen(false)}>
                                <li
                                    className={cn(
                                        "sidebar-nav-item flex items-center gap-2 px-4 py-2 rounded-xl",
                                        pathname === url && "shad-active"
                                    )}
                                >
                                    <Image
                                        src={icon}
                                        alt={name}
                                        width={24}
                                        height={24}
                                        className={cn(
                                            "nav-icon",
                                            pathname === url && "nav-icon-active"
                                        )}
                                    />
                                    <p>{name}</p>
                                </li>
                            </Link>
                        ))}
                    </ul>
                </nav>

                {/* User Info at Bottom */}
                <div className="p-4 border-t border-light-400/20">
                    <div className="sidebar-user-info flex items-center gap-2">
                        <div className="sidebar-user-avatar bg-brand flex-center text-white font-semibold w-8 h-8 rounded-full flex items-center justify-center">
                            {user?.first_name?.charAt(0).toUpperCase() || "U"}
                        </div>
                        <div>
                            <p className="subtitle-2 text-light-100">
                                {user?.first_name && user?.last_name
                                    ? `${user.first_name} ${user.last_name}`
                                    : user?.first_name || "User"}
                            </p>
                            <p className="caption text-light-200">{user?.email}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* FileUploader modal */}
            {showUploader && (
                <FileUploader
                    isOpen={showUploader}
                    onClose={() => setShowUploader(false)} // CLOSE modal callback
                />
            )}
        </div>
    );
};

export default MobileNavigation;