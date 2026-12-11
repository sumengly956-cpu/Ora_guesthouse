// Edit this file to change the text and photos on the page.
// Photos are local files in /public/assets (served at /assets/...).
const photo = (n) => `/assets/photo_${n}_2026-12-11_11-41-43.jpg`;
export const hotel = {
    name: "Ora Guesthouse",
    city: "Siem Reap, Cambodia",
    address: "Krong Siem Reap, Siem Reap, Cambodia",
    phone: "+855 00 000 000",
    email: "hello@example.com",
    rating: 7.0,
    ratingLabel: "Good",
    reviews: 1,
    checkInTime: "14:00",
    checkOutTime: "12:00",
    mapQuery: "Siem Reap, Cambodia",
    description: [
        "A quiet garden guesthouse in Siem Reap, a short ride from the town centre and the Angkor temples. Sixteen rooms open onto leafy grounds, with a pool to cool off in after a day of sightseeing.",
        "Every room has air conditioning, a writing desk, a TV, tea and coffee, and a private bathroom with a shower. We can arrange bicycle and car hire, airport pick-up, and tickets and tours for the temples.",
        "A traditional Khmer restaurant is a few minutes away, and the airport is about a 15-minute drive.",
    ],
    images: [
        photo(18), // pool
        photo(6),
        photo(8),
        photo(9),
        photo(10),
        photo(11),
        photo(14),
        photo(15),
        photo(16),
        photo(7),
        photo(12),
        photo(13), // bathroom
        photo(17), // bathroom
    ],
    popularFacilities: [
        { icon: "📶", label: "Free Wi-Fi" },
        { icon: "🛎️", label: "24-hour reception" },
        { icon: "🏊", label: "Swimming pool" },
        { icon: "🚲", label: "Bicycle hire" },
        { icon: "🚭", label: "Non-smoking rooms" },
        { icon: "❄️", label: "Air conditioning" },
        { icon: "🅿️", label: "Free parking" },
        { icon: "🐾", label: "Pets allowed" },
    ],
    attractions: [
        { name: "Phsar Kraoum Thmei", distance: "200 m" },
        { name: "Crocodile Farm", distance: "300 m" },
        { name: "Rolok Fitness Center", distance: "350 m" },
        { name: "Wat Svay", distance: "450 m" },
        { name: "Community First", distance: "500 m" },
        { name: "Angkor National Museum", distance: "10 min by car" },
        { name: "Angkor International Airport", distance: "14 km" },
    ],
    amenityGroups: [
        {
            title: "General",
            items: ["Non-smoking rooms", "Wi-Fi", "Free parking", "Safe deposit box", "24-hour reception", "Pets allowed", "Security"],
        },
        { title: "Dining", items: ["Electric kettle", "Tea and coffee in room"] },
        { title: "Leisure and sports", items: ["Saltwater pool", "Sun loungers", "Garden", "Cycling"] },
        { title: "Services", items: ["Airport shuttle (paid)", "Housekeeping", "Car hire", "Laundry", "Tour and ticket help"] },
        { title: "In your room", items: ["Air conditioning", "Writing desk", "Flat-screen TV", "Free toiletries", "Hairdryer and towels"] },
    ],
};
