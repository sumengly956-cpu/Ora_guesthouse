import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Hero from "../components/Hero";
import SearchBar from "../components/SearchBar";
import Overview from "../components/Overview";
import Gallery from "../components/Gallery";
import Lightbox from "../components/Lightbox";
import Location from "../components/Location";
import Rooms from "../components/Rooms";
import Amenities from "../components/Amenities";
import { addDays, toISO } from "../utils/dates";
export default function Home() {
    const [search, setSearch] = useState(() => {
        const today = toISO(new Date());
        return { checkIn: today, checkOut: addDays(today, 1), adults: 2, children: 0 };
    });
    const [lightbox, setLightbox] = useState(null);
    const location = useLocation();
    // Lets links like "/#rooms" scroll to the section, also from other pages
    useEffect(() => {
        if (location.hash) {
            document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
        }
        else {
            window.scrollTo(0, 0);
        }
    }, [location]);
    return (<>
      <Hero onOpenGallery={setLightbox}/>
      <SearchBar value={search} onApply={setSearch}/>
      <Overview />
      <Gallery onOpen={setLightbox}/>
      <Location />
      <Rooms key={JSON.stringify(search)} search={search}/>
      <Amenities />
      {lightbox !== null && (<Lightbox index={lightbox} onChange={setLightbox} onClose={() => setLightbox(null)}/>)}
    </>);
}
