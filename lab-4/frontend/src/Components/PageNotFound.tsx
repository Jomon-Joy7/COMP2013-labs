import { Link } from "react-router-dom";
export default function PageNotfound() {
  return (
    <div>
      <h2>Page Not Found</h2>
      <Link to="/">Back to Home</Link>
    </div>
  );
}
