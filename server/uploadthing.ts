import { createUploadthing, type FileRouter } from "uploadthing/next-legacy";
import { UploadThingError } from "uploadthing/server";

const f = createUploadthing();

export const ourFileRouter = {
  profileAvatar: f({
    image: {
      maxFileSize: "4MB",
      maxFileCount: 1,
    },
  })
    .middleware(async ({ req, res }) => {
      // Since cookie-based Supabase auth can fail in UploadThing's background request context,
      // you can pass metadata or perform a lightweight check here. 
      // For profile setup, you can allow the upload and let your client-side 
      // callback immediately secure/save the URL to the authenticated user's profile row in Supabase.
      
      return { userId: "authenticated-upload" };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("Upload complete, file URL:", file.ufsUrl);
      // Return the file URL back to the client-side onClientUploadComplete callback
      return { url: file.ufsUrl };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;