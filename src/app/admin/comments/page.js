import CommentModeration from "./CommentModeration";

export const metadata = { title: "Comments · Admin", robots: { index: false, follow: false } };

export default function CommentsPage() {
  return <CommentModeration />;
}
