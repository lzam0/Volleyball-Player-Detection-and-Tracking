"use client"

import Image from 'next/image'
import { useAuth } from '@/context/AuthContext'
import FileUploader from "@/components/features/FileUploader";

const Header = () => {
  const { user, logout } = useAuth()

  return (
    <header className="header">
      <div className="header-wrapper">
        <FileUploader />

        {/* Sign out button */}
        <button onClick={logout} className="sign-out-button">
          <Image
            src="/assets/icons/logout.svg" // Add a logout icon or use text
            alt="Sign out"
            width={24}
            height={24}
          />
        </button>
      </div>
    </header>
  )
}

export default Header