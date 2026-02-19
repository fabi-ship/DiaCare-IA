import { useState } from "react"
import Signup from "./components/signup"
import Login from "./components/login"
export default function Form() {
    const [isOpenLogin, setIsOpenLogin] = useState(true)
    return (
        <div className="min-h-screen flex items-center justify-center p-[15]">
            <div className="flex items-center justify-center flex-col">
                
                <div>
                    <div className="flex items-center justify-between gap-4 mb-8">
                        <button className="rounded-lg px-4 bg-gradient-to-r from-purple-500 to-purple-300 text-lg font-bold py-2 hover:shadow-xl" onClick={() => setIsOpenLogin(true)}>CONNEXION</button>
                        <button onClick={() => setIsOpenLogin(false)}>INSCRIPTION</button>
                    </div>
                    {isOpenLogin ? <Login /> : <Signup />}
                </div>
            </div>
        </div>
    )
}