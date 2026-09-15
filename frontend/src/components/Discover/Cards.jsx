import { Card, Image } from "@heroui/react";
import { color } from "framer-motion";

export default function Cards({ data, selected = false }) {

  return (
    <Card
      isFooterBlurred
      radius="lg"
      style={
        selected
          ? { backgroundImage: "linear-gradient(to right, #2563eb, #dc2626)" }
          : {}
      }

      className="
      bg-gray-700
    p-2 w-[150px] shrink-0 rounded-2xl 
    transition-all duration-300
  "
    >
      <Image
        alt={data?.title}
        className="object-cover rounded-2xl"
        src={`https://image.tmdb.org/t/p/w500/${data?.poster_path}`}
      />
    </Card>

  );
}
