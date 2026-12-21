import React, { useState } from "react";
import {
	Avatar,
	ListItemAvatar,
	Alert,
	Rating,
	Button,
	Grid2,
	List,
	Box,
	Typography,
	Stack,
	Divider,
	ListItem,
	ListItemText,
} from "@mui/material";
import { convertImage } from "./../../utils/convertImage";
import { getApiMessage } from "../../types/errors";
import { FormTextField, FormButton } from "../StyledComponents";
import { Star, Person } from "@mui/icons-material";
import axiosClient from "../../axiosClient";
import { useStateContext } from "../../context/contextprovider";

//TODO: add the api requests to the services
//TODO: add action
interface RatingReview {
	id: string;
	stars: number;
	comment?: string;
	user?: { id?: string; name?: string; picture?: { data: ArrayBuffer } };
	[key: string]: unknown;
}

/** The legacy surgery payload this section was built against. Rewired to the .NET DTOs in phase 3. */
interface SurgeryRatingsData {
	metadata?: { id?: string; leadSurgeonId?: string };
	/** The .NET detail DTO carries the id and lead at the top level. */
	id?: string;
	leadSurgeonId?: string;
	team?: Array<{ id?: string; doctorId?: string }>;
	ratings?: {
		average?: number | null;
		count?: number;
		breakdown?: RatingReview[];
	};
	[key: string]: unknown;
}

export default function RatingsSection({
	surgeryData,
	updateRatingsState,
}: {
	surgeryData: SurgeryRatingsData;
	updateRatingsState: (ratings: RatingReview[]) => void;
}) {
	const [newRatingStars, setNewRatingStars] = useState(0);
	const [newRatingComment, setNewRatingComment] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);
	const [editingRatingId, setEditingRatingId] = useState<string | null>(null);
	const [editingRatingStars, setEditingRatingStars] = useState(0);
	const [editingRatingComment, setEditingRatingComment] = useState("");

	// The id comes from /api/auth/me, not from decoding the access token in the browser. The old
	// version returned a promise, so `!isAuthorizedToRate` was always false and everyone could rate.
	const { user } = useStateContext();
	const currentUserId = user?.id ?? null;
	const leadSurgeonId = surgeryData.leadSurgeonId ?? surgeryData.metadata?.leadSurgeonId;
	const isAuthorizedToRate =
		!!currentUserId &&
		((surgeryData.team?.some(
			(member) => (member.doctorId ?? member.id) === currentUserId
		) ?? false) ||
			currentUserId === leadSurgeonId);

	const surgeryId = surgeryData.id ?? surgeryData.metadata?.id;

	/** GET /api/surgeries/{id}/ratings, mapped to the shape this section draws. */
	const refreshRatings = async () => {
		if (!surgeryId) return;
		const { data } = await axiosClient.get<
			Array<{ id: string; stars: number; comment?: string; reviewerId: string; reviewerName: string }>
		>(`/surgeries/${surgeryId}/ratings`);
		updateRatingsState(
			(data ?? []).map((rating) => ({
				id: rating.id,
				stars: rating.stars,
				comment: rating.comment,
				user: { id: rating.reviewerId, name: rating.reviewerName },
			}))
		);
	};

	const handleRatingSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsSubmitting(true);
		setFormError(null);
		try {
			if (!surgeryId) throw new Error("No surgery selected.");
			await axiosClient.post(
				`/surgeries/${surgeryId}/ratings`,
				{ stars: newRatingStars, comment: newRatingComment.trim() || undefined },
				{ withCredentials: true }
			);
			await refreshRatings();
			setNewRatingStars(0);
			setNewRatingComment("");
		} catch (error) {
			setFormError(getApiMessage(error, "Failed to submit rating"));
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleEditRating = (review: RatingReview) => {
		setEditingRatingId(review.id);
		setEditingRatingStars(review.stars);
		setEditingRatingComment(review.comment ?? "");
	};

	const cancelEditing = () => {
		setEditingRatingId(null);
	};

	const handleUpdateRating = async (e: React.FormEvent, ratingId: string) => {
		e.preventDefault();
		try {
			if (!surgeryId) throw new Error("No surgery selected.");
			await axiosClient.patch(
				`/surgeries/${surgeryId}/ratings/${ratingId}`,
				{ stars: editingRatingStars, comment: editingRatingComment },
				{ withCredentials: true }
			);
			await refreshRatings();
			setEditingRatingId(null);
		} catch (error) {
			console.error(error);
		}
	};

	const handleDeleteRating = async (ratingId?: string) => {
		try {
			if (!surgeryId || !ratingId) throw new Error("No rating selected.");
			await axiosClient.delete(`/surgeries/${surgeryId}/ratings/${ratingId}`, {
				withCredentials: true,
			});
			await refreshRatings();
		} catch (error) {
			console.error(error);
		}
	};

	const renderRatingReview = (review: RatingReview, index: number) => {
		const isEditing = editingRatingId === review.id;
		// The reviewer id comes from /api/auth/me. The old check compared it against the access
		// token string, so nobody ever matched their own review and the edit and delete controls
		// never appeared.
		const isUserReview = !!currentUserId && review.user?.id === currentUserId;
		return (
			<React.Fragment key={review.id}>
				<ListItem alignItems="flex-start">
					<ListItemAvatar>
						<Avatar
							src={
								review.user?.picture?.data
									? convertImage(review.user.picture.data)
									: undefined
							}>
							{review.user ? (review.user.name?.split(" ")[1]?.[0] ?? "") : <Person />}
						</Avatar>
					</ListItemAvatar>
					<ListItemText
						primary={
							<>
								<Rating
									value={review.stars}
									precision={0.5}
									readOnly
									size="small"
								/>
								<Typography
									component="span"
									variant="body2"
									color="text.secondary"
									sx={{ display: "flex" }}>
									{review.user?.name || "Anonymous"}
								</Typography>
							</>
						}
						secondary={
							<>
								{isEditing ? (
									<form onSubmit={(e) => handleUpdateRating(e, review.id)}>
										<Box sx={{ mt: 1 }}>
											<Stack spacing={2}>
												<Rating
													name="edit-rating"
													value={editingRatingStars}
													precision={0.5}
													onChange={(_e, newValue) =>
														setEditingRatingStars(newValue ?? 0)
													}
												/>
												<FormTextField
													label="Comment"
													variant="outlined"
													fullWidth
													multiline
													rows={2}
													value={editingRatingComment}
													onChange={(e) =>
														setEditingRatingComment(e.target.value)
													}
												/>
												<Box sx={{ display: "flex", gap: 1 }}>
													<Button type="submit" variant="contained">
														Save
													</Button>
													<Button variant="outlined" onClick={cancelEditing}>
														Cancel
													</Button>
												</Box>
											</Stack>
										</Box>
									</form>
								) : (
									<>
										<Typography
											component="span"
											variant="body2"
											color="text.primary">
											{review.comment}
										</Typography>
										{isUserReview && (
											<Box sx={{ mt: 1 }}>
												<Button
													variant="outlined"
													size="small"
													onClick={() => handleEditRating(review)}
													sx={{ mr: 1 }}>
													Update
												</Button>
												<Button
													variant="outlined"
													size="small"
													color="error"
													onClick={() => handleDeleteRating(review.id)}>
													Delete
												</Button>
											</Box>
										)}
									</>
								)}
								<Typography
									component="div"
									variant="caption"
									color="text.secondary">
									{new Date(String(review.createdAt ?? "")).toLocaleDateString()}
								</Typography>
							</>
						}
					/>
				</ListItem>
				{(index < (surgeryData.ratings?.breakdown?.length ?? 0) - 1) && <Divider />}
			</React.Fragment>
		);
	};

	return (
		<Box mt={3}>
			<Typography variant="h6" gutterBottom>
				<Star sx={{ verticalAlign: "middle", mr: 1 }} />
				Ratings & Reviews
			</Typography>

			<Grid2 container spacing={3} alignItems="center" mb={3}>
				<Grid2>
					<Typography variant="h2" component="div">
						{surgeryData.ratings?.average?.toFixed(1) ?? "0"}
					</Typography>
				</Grid2>
				<Grid2>
					<Rating
						value={surgeryData.ratings?.average || 0}
						precision={0.5}
						readOnly
						size="large"
					/>
					<Typography variant="body2" color="text.secondary">
						{surgeryData.ratings?.count || "0"} reviews
					</Typography>
				</Grid2>
			</Grid2>
			{(surgeryData.ratings?.breakdown?.length ?? 0) > 0 && surgeryData.ratings ? (
				<List>
					{(surgeryData.ratings?.breakdown ?? []).map((review: RatingReview, index: number) =>
						renderRatingReview(review, index)
					)}
				</List>
			) : (
				<Typography variant="body2" color="text.secondary">
					No reviews yet
				</Typography>
			)}
			{/* New Rating Form */}
			<form onSubmit={handleRatingSubmit}>
				<Box mt={3}>
					<Typography variant="h6" gutterBottom>
						Add Your Rating
					</Typography>
					{!isAuthorizedToRate && (
						<Alert severity="warning" sx={{ marginY: "1rem" }}>
							You are not authorized to add a rating for this surgery.
						</Alert>
					)}
					<Stack spacing={2}>
						<Rating
							name="new-rating"
							value={newRatingStars}
							precision={0.5}
							onChange={(_e, newValue) => setNewRatingStars(newValue ?? 0)}
							disabled={!isAuthorizedToRate}
						/>
						<FormTextField
							label="Comment"
							variant="outlined"
							fullWidth
							multiline
							rows={3}
							value={newRatingComment}
							onChange={(e) => setNewRatingComment(e.target.value)}
							disabled={!isAuthorizedToRate}
						/>
						{formError && <Alert severity="error">{formError}</Alert>}
						<FormButton
							variant="contained"
							type="submit"
							disabled={
								!isAuthorizedToRate || isSubmitting || newRatingStars === 0
							}>
							{isSubmitting ? "Submitting..." : "Submit Rating"}
						</FormButton>
					</Stack>
				</Box>
			</form>
		</Box>
	);
}
