import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Bluff Masters — Trust no one. Fool everyone.',description:'The bluffing trivia party game. Write a lie, bet on the truth, fool your friends. Play free with 3–8 players or try bots.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
