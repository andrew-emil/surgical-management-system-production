import { Container, Typography, Button, Box } from "@mui/material";
import { spacingScale, typeScale } from "../theme/tokens";
import { Link as RouterLink } from "react-router-dom"; // If using React Router

function NotFoundPage() {
  return (
    <Container
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        textAlign: "center",
      }}
    >
      <Box sx={{ mb: 4 }}>
        <Typography
          sx={{ ...typeScale.display, fontSize: "4rem", color: "primary.main" }}>
          404
        </Typography>
        <Typography component="h1" sx={{ ...typeScale.title, mb: 1 }}>
          Page not found
        </Typography>
        <Typography sx={{ ...typeScale.body, color: "text.secondary", mb: `${spacingScale.xl}px` }}>
          The page you were looking for does not exist, or it moved.
        </Typography>
      </Box>

      <Box sx={{ display: "flex", gap: `${spacingScale.md}px` }}>
        <Button variant="contained" component={RouterLink} to="/">
          Go to Home
        </Button>
      </Box>
    </Container>
  );
}

export default NotFoundPage;
