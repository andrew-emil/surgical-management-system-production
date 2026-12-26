import SuccessRateChart from "../components/SuccesRateChart";
import ComplicationChart from "../components/ComplicationsChart";
import { PageHeader } from "../../components/layout";
import DataCountCard from "../components/DataCountCards";
import { Container } from "@mui/material";

const AdminDashboard = () => {
	return (
		<Container sx={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
			<PageHeader title="Dashboard" subtitle="Numbers, success rates and complications." />
			<DataCountCard />
			<SuccessRateChart />
			<ComplicationChart />
		</Container>
	);
};

export default AdminDashboard;
