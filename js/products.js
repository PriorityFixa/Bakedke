/* =========================================================
   WHAT THE BAKERY SELLS
   Names, photos and descriptions live here. Each size has its own id.
   The ids and prices must also be in CATALOGUE in worker-index.js: the Worker's
   price is the one charged, and the page updates itself to match it.
   All names, sizes and prices below are SAMPLES.
========================================================= */
const CATEGORIES = [
    { id: "cakes", name: "Cakes" },
    { id: "bread", name: "Bread" },
    { id: "granola", name: "Granola" },
    { id: "cookies", name: "Cookies" }
];

const PRODUCTS = [
    { name: "Chocolate cake", category: "cakes", image: "images/chocolate-cake.jpg", text: "Dark cocoa sponge covered in chocolate.",
      sizes: [{ id: "cake-chocolate-1kg", label: "1 kg", price: 2200 }, { id: "cake-chocolate-2kg", label: "2 kg", price: 4200 }] },
    { name: "Vanilla celebration cake", category: "cakes", image: "images/vanilla-celebration-cake.jpg", text: "Vanilla layers with piped buttercream.",
      sizes: [{ id: "cake-vanilla-1kg", label: "1 kg", price: 2000 }, { id: "cake-vanilla-2kg", label: "2 kg", price: 3800 }] },
    { name: "Carrot cake", category: "cakes", image: "images/carrot-cake.jpg", text: "Spiced carrot cake with a smooth white topping.",
      sizes: [{ id: "cake-carrot-1kg", label: "1 kg", price: 2300 }, { id: "cake-carrot-2kg", label: "2 kg", price: 4400 }] },
    { name: "Lemon ring cake", category: "cakes", image: "images/lemon-cake.jpg", text: "A plain lemon cake for tea, dusted with sugar.",
      sizes: [{ id: "cake-lemon", label: "Whole cake", price: 1500 }] },

    { name: "White loaf", category: "bread", image: "images/white-loaf.jpg", text: "Soft tin loaf for toast and sandwiches.",
      sizes: [{ id: "bread-white", label: "One loaf", price: 180 }] },
    { name: "Brown loaf", category: "bread", image: "images/brown-loaf.jpg", text: "Wholemeal loaf with a firm crust.",
      sizes: [{ id: "bread-brown", label: "One loaf", price: 220 }] },
    { name: "Banana bread", category: "bread", image: "images/banana-bread.jpg", text: "Made with ripe bananas. Slices well.",
      sizes: [{ id: "bread-banana", label: "One loaf", price: 500 }] },

    { name: "Honey nut granola", category: "granola", image: "images/honey-nut-granola.jpg", text: "Baked in clusters, packed in a jar.",
      sizes: [{ id: "granola-honey-250g", label: "250 g", price: 350 }, { id: "granola-honey-500g", label: "500 g", price: 650 }, { id: "granola-honey-1kg", label: "1 kg", price: 1200 }] },
    { name: "Pecan granola", category: "granola", image: "images/pecan-granola.jpg", text: "Toasted oats with whole pecans.",
      sizes: [{ id: "granola-pecan-250g", label: "250 g", price: 450 }, { id: "granola-pecan-500g", label: "500 g", price: 850 }] },

    { name: "Chocolate chip cookies", category: "cookies", image: "images/chocolate-chip-cookies.jpg", text: "Thick, with plenty of chocolate.",
      sizes: [{ id: "cookies-choc-6", label: "Box of 6", price: 300 }, { id: "cookies-choc-12", label: "Box of 12", price: 550 }] },
    { name: "Oat cookies", category: "cookies", image: "images/oat-cookies.jpg", text: "Chewy in the middle, crisp at the edge.",
      sizes: [{ id: "cookies-oat-6", label: "Box of 6", price: 280 }, { id: "cookies-oat-12", label: "Box of 12", price: 520 }] },
    { name: "Shortbread", category: "cookies", image: "images/shortbread.jpg", text: "Buttery and not too sweet.",
      sizes: [{ id: "cookies-short-6", label: "Box of 6", price: 280 }, { id: "cookies-short-12", label: "Box of 12", price: 520 }] }
];
