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

export const FormTextField = styled(TextField)(() => ({
	width: "100%",
	marginBottom: "1rem",
}));

export const FormButton = styled(Button)(() => ({
	width: "100%",
}));

export const FormTitle = styled(Typography)(() => ({
	fontSize: "1.5rem",
	fontWeight: 700,
	letterSpacing: "-0.02em",
	marginBottom: "0.5rem",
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
	maxWidth: variant === "register" ? "740px" : "400px",
	position: "relative",
	zIndex: 1,
	padding: "2rem",
	borderRadius: "1rem",
	backgroundColor: theme.palette.background.paper,
	border: `1px solid ${theme.palette.divider}`,
}));

export const FormContainer = styled(Container)(() => ({
	minHeight: "100vh",
	display: "flex",
	justifyContent: "center",
	alignItems: "center",
	gap: "1rem",
	paddingTop: "1.5rem",
	paddingBottom: "1.5rem",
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
