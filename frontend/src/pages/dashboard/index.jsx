import Header from "../../components/common/Header";
import SearchBox from "./components/SearchBox";

function Dashboard() {
  return (
    <div>
      <Header
        title="Dashboard"
        description="Search for a Google place and manage its reviews."
      />

      <div className="mt-7">
        <SearchBox />
      </div>
    </div>
  );
}

export default Dashboard;
