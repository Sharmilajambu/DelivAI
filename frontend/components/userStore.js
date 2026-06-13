const DEFAULT_USERS = [
  { username: "admin", email: "admin@delivai.com", password: "Admin@123", name: "Admin User", role: "super_admin", assignedProjects: ["BFSI", "Healthcare", "Retail", "Manufacturing", "Telecom"] },
  { username: "dm", email: "dm@delivai.com", password: "DM@123", name: "Delivery Manager", role: "delivery_manager", assignedProjects: ["BFSI", "Healthcare", "Retail"] },
  { username: "tl", email: "tl@delivai.com", password: "TL@123", name: "Tech Lead", role: "tech_lead", assignedProjects: ["BFSI"] },
  { username: "pm", email: "pm@delivai.com", password: "PM@123", name: "Project Manager", role: "project_manager", assignedProjects: ["BFSI"] },
  { username: "client", email: "client@delivai.com", password: "Client@123", name: "Client User", role: "client", assignedProjects: ["BFSI"] },
  { username: "legacy_admin", email: "admin@delivai.com", password: "admin", name: "Admin", role: "super_admin", assignedProjects: ["BFSI", "Healthcare", "Retail", "Manufacturing", "Telecom"] }
];

const getStoredUsers = () => {
  if (typeof window === "undefined") return DEFAULT_USERS;
  try {
    const data = localStorage.getItem("delivai_users");
    if (!data) {
      localStorage.setItem("delivai_users", JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    }
    const parsed = JSON.parse(data);
    // If the seeded admin@delivai.com is missing, reset/re-seed
    if (!parsed.some(u => u.email === "admin@delivai.com")) {
      localStorage.setItem("delivai_users", JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    }
    return parsed;
  } catch (e) {
    console.error("Failed to parse users from localStorage", e);
    return DEFAULT_USERS;
  }
};

const saveUsers = (usersList) => {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("delivai_users", JSON.stringify(usersList));
    } catch (e) {
      console.error("Failed to save users to localStorage", e);
    }
  }
};

export const getUsers = () => {
  return getStoredUsers();
};

export const findUser = (username, password) => {
  const users = getStoredUsers();
  return users.find(
    (u) =>
      (u.username.toLowerCase() === username.toLowerCase() ||
        u.email.toLowerCase() === username.toLowerCase()) &&
      u.password === password
  );
};

export const userExists = (username) => {
  const users = getStoredUsers();
  return users.some(
    (u) =>
      u.username.toLowerCase() === username.toLowerCase() ||
      u.email.toLowerCase() === username.toLowerCase()
  );
};

export const addUser = (user) => {
  const users = getStoredUsers();
  users.push(user);
  saveUsers(users);
};