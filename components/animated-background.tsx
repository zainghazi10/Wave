"use client";

import { motion } from "framer-motion";

export function AnimatedBackground() {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden">
      <motion.div
        className="absolute left-1/2 top-1/2 h-96 w-96 rounded-full bg-indigo-500/30 blur-3xl"
        initial={{ x: "-50%", y: "-50%", scale: 0.8, opacity: 0.5 }}
        animate={{
          x: ["-50%", "-60%", "-40%", "-50%"],
          y: ["-50%", "-40%", "-60%", "-50%"],
          scale: [0.8, 1.2, 0.9, 0.8],
          opacity: [0.5, 0.7, 0.6, 0.5],
        }}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      <motion.div
        className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-purple-500/30 blur-3xl"
        initial={{ x: "0%", y: "0%", scale: 0.7, opacity: 0.4 }}
        animate={{
          x: ["0%", "10%", "-5%", "0%"],
          y: ["0%", "-10%", "5%", "0%"],
          scale: [0.7, 1.1, 0.8, 0.7],
          opacity: [0.4, 0.6, 0.5, 0.4],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    </div>
  );
}
