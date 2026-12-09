import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import GlobalStyles from "@mui/material/GlobalStyles";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { styled } from "@mui/material/styles";
import AuthForm from "../components/auth/AuthForm.jsx";
import useAuthForm from "../hooks/useAuthForm.js";
import { logIn, signUp } from "../services/auth/authService.js";

// The whole window, in the surface color. The page scrolls when its content is taller.
const Screen = styled(Box)(({ theme }) => ({
  minHeight: "100dvh",
  boxSizing: "border-box",
  display: "flex",
  padding: theme.spacing(2),
  [theme.breakpoints.up("sm")]: { padding: theme.spacing(3) },
}));

// `margin: auto` centres the card in the screen, and, unlike centring the screen's content, lets a
// card taller than the window scroll instead of being cut off at the top.
const CentredCard = styled(Card)({ width: "100%", maxWidth: 440, margin: "auto" });

/**
 * The first page: logging in or signing up (AuthForm). On a computer the form is on a card in the
 * middle of the window; on a phone (narrower than the theme's `sm`) it fills the width. The form's
 * state lives here (useAuthForm), because switching between the two layouts draws the form again.
 *
 * `onAuthenticated(user)` is called with the account once logging in or signing up worked.
 */
export default function AuthPage({ onAuthenticated }) {
  const wide = useMediaQuery((theme) => theme.breakpoints.up("sm"), { noSsr: true });
  const form = useAuthForm(handleSubmit);

  async function handleSubmit(mode, { username, password }) {
    const user = await (mode === "signUp" ? signUp : logIn)(username, password);
    onAuthenticated(user);
  }

  const content = (
    <>
      <Typography variant="headlineMedium" component="h1">
        Family planner
      </Typography>
      <Typography variant="bodyMedium" component="p" sx={{ color: "text.secondary", mt: 0.5, mb: 3 }}>
        Plan together with your family.
      </Typography>
      <AuthForm form={form} />
    </>
  );

  return (
    <Screen>
      {/* Only while this page is shown: the browser's margin off, and the surface color behind it. */}
      <GlobalStyles styles={(theme) => ({ body: { margin: 0, backgroundColor: theme.palette.background.default } })} />
      {wide ? (
        <CentredCard>
          <CardContent>{content}</CardContent>
        </CentredCard>
      ) : (
        <Box sx={{ width: "100%" }}>{content}</Box>
      )}
    </Screen>
  );
}
