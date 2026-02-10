import React from "react";
import Image from "next/image";

const Layout = ({ children }: { children: React.ReactNode}) => {
    return(
        <div className="flex min-h-screen">
            {/* Left side - Branding */}
            <section className="lg:flex lg:w-1/2 bg-brand p-10 flex-col justify-between">
                <div className="flex max-h-[800px] max-w-[430px] flex-col justify-center space-y-12">
                    <Image 
                        src="/favicon.ico" 
                        alt="logo" 
                        width={48} 
                        height={48} 
                        className="h-auto" 
                    />
                    <div className="space-y-5 text-white">
                        <h1 className="h1 text-white">
                            Volleyball Analysis
                        </h1>
                        <p className="body-1">
                            This is a place you can analyse volleyball footage.
                        </p>
                    </div>
                </div>
            </section>

            {/* Right side - Auth Forms */}
            <section className="flex flex-1 flex-col items-center justify-center bg-light-400 p-4 py-10 lg:justify-center lg:p-10">
                <div className="w-full max-w-[580px]">
                    <div className="mb-16 lg:hidden">
                        
                    </div>
                    {children}
                </div>
            </section>
        </div>
    )
};

export default Layout;