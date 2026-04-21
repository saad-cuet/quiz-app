import { io } from "socket.io-client";

// Always connect through the Vite proxy so remote devices (phones, laptops)
// reach the Mac's backend instead of their own localhost.
const socket = io(window.location.origin, { autoConnect: false });

export default socket;
