import React from 'react'
import { Button } from "@/components/ui/button"
import FileUploader from './FileUploader'

const Header = () => {
  return (
    <header className="header">
        <div className="header-wrapper">
            {/* FileUploader */}
            <FileUploader />

            <form>
                <Button type="submit" className="sign-out-button">
                    {/* TODO Logout Image */}
                    Logout Image 
                </Button>
            </form>
        </div>
    </header>
  )
}

export default Header
