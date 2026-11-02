import { createRouteHandler } from "uploadthing/next-legacy";
import { ourFileRouter } from "@/server/uploadthing"; // Adjust this path if your server router is located elsewhere

export default createRouteHandler({
  router: ourFileRouter,
});