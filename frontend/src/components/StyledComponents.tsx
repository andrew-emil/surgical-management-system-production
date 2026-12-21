import { useState, type MouseEvent } from "react";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import {
	Button,
	Card,
	Container,
	IconButton,
	InputAdornment,
	TextField,
	Typography,
	type CardProps,
	type TextFieldProps,
} from "@mui/material";
import { styled } from "@mui/material/styles";
import { radii, spacingScale, typeScale } from "../theme/tokens";

export const FormTextField = styled(TextField)(() => ({
	width: "100%",
	marginBottom: `${spacingScale.md}px`,
}));

export const FormButton = styled(Button)(() => ({
	width: "100%",
}));

export const FormTitle = styled(Typography)(({ theme }) => ({
	...typeScale.title,
	color: theme.palette.text.primary,
	marginBottom: `${spacingScale.sm}px`,
	textAlign: "center",
}));

export interface FormCardProps extends Omit<CardProps, "variant"> {
	variant?: CardProps["variant"] | "register";
}

export const FormCard = styled(
	({ variant, className = "", ...props }: FormCardProps) => {
		const muiVariant = variant === "register" ? "elevation" : variant;
		return (
			<Card
				{...props}
				variant={muiVariant}
				className={`animate-fade-up ${className}`.trim()}
			/>
		);
	},
	{
		shouldForwardProp: (prop) => prop !== "variant",
	}
)<FormCardProps>(({ theme, variant }) => ({
	width: "100%",
	maxWidth: variant === "register" ? "760px" : "420px",
	position: "relative",
	zIndex: 1,
	padding: `${spacingScale.xl}px`,
	borderRadius: `${radii.lg}px`,
	backgroundColor: theme.palette.background.paper,
	// No border: a card is a surface, separated by its shadow and the canvas behind it.
	border: "none",
}));

export const FormContainer = styled(Container)(() => ({
	minHeight: "100vh",
	display: "flex",
	justifyContent: "center",
	alignItems: "center",
	gap: `${spacingScale.md}px`,
	paddingTop: `${spacingScale.xl}px`,
	paddingBottom: `${spacingScale.xl}px`,
}));

export const StyledImg = styled("img")(({ theme }) => ({
	width: 100,
	height: 100,
	borderRadius: "50%",
	objectFit: "contain",
	border: `2px solid ${theme.palette.primary.main}`,
	boxShadow: theme.shadows[2],
	marginBottom: "0.5rem",
}));

export function PasswordTextField(props: TextFieldProps) {
	const [showPassword, setShowPassword] = useState(false);

	const handleClickShowPassword = () => {
		setShowPassword((prev) => !prev);
	};

	const handleMouseDownPassword = (event: MouseEvent<HTMLButtonElement>) => {
		event.preventDefault();
	};

	return (
		<FormTextField
			{...props}
			type={showPassword ? "text" : "password"}
			slotProps={{
				...props.slotProps,
				input: {
					endAdornment: (
						<InputAdornment position="end">
							<IconButton
								aria-label="toggle password visibility"
								onClick={handleClickShowPassword}
								onMouseDown={handleMouseDownPassword}
								edge="end">
								{showPassword ? <VisibilityOff /> : <Visibility />}
							</IconButton>
						</InputAdornment>
					),
				},
			}}
		/>
	);
}
