const db = require("../config/db");
// calculate remaining days
const getRemainingDays = (endDate) => {
  const today = new Date();
  const end = new Date(endDate);
  const diff = Math.ceil((end - today) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
};

// GET all subscriptions
exports.getAllSubscriptions = (req, res) => {
  const sql = "SELECT * FROM subscriptions";

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json(err);

    const data = results.map((sub) => {
      const remaining = getRemainingDays(sub.end_date);
      const newStatus = remaining <= 0 ? "Expired" : "Active";

      // If status changed → update DB silently
      if (sub.status !== newStatus) {
        db.query(
          "UPDATE subscriptions SET status = ? WHERE subscription_id = ?",
          [newStatus, sub.subscription_id]
        );
      }

      return {
        ...sub,
        status: newStatus,
        remaining_days: remaining,
      };
    });

    res.json(data);
  });
};


// GET subscription by ID
exports.getSubscriptionById = (req, res) => {
  const { id } = req.params;

  db.query(
    "SELECT * FROM subscriptions WHERE subscription_id = ?",
    [id],
    (err, results) => {
      if (err) return res.status(500).json(err);
      if (results.length === 0)
        return res.status(404).json({ message: "Not found" });

      const sub = results[0];
      res.json({
        ...sub,
        remaining_days: getRemainingDays(sub.end_date),
      });
    }
  );
};

// POST create subscription
const formatDate = (date) => {
  return new Date(date).toISOString().split("T")[0];
};

exports.createSubscription = (req, res) => {
  if (!req.body) {
    return res.status(400).json({ message: "Request body is missing" });
  }

  const { user_email, plan_name, start_date, end_date,monthly_cost,status } = req.body;

  if (!user_email || !plan_name || !start_date || !end_date || !monthly_cost || !status) {
    return res.status(400).json({ message: "All fields are required" });
  }

  const sql = `
    INSERT INTO subscriptions
    (user_email, plan_name, start_date, end_date,monthly_cost, status)
    VALUES (?, ?, ?, ?, ?,?)
  `;

  db.query(
    sql,
    [
      user_email,
      plan_name,
      formatDate(start_date),
      formatDate(end_date),
      monthly_cost,
      status
    ],
    (err, result) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.status(201).json({
        message: "Subscription created",
        subscription_id: result.insertId,
      });
    }
  );
};

// UPDATE subscription
exports.updateSubscription = (req, res) => {
  const { id } = req.params;

  if (!req.body) {
    return res.status(400).json({ message: "Request body is missing" });
  }

  const { user_email, plan_name, start_date, end_date,monthly_cost, status } = req.body;

  if (!user_email || !plan_name || !start_date || !end_date || !monthly_cost || !status) {
    return res.status(400).json({ message: "All fields are required" });
  }

  const sql = `
    UPDATE subscriptions
    SET user_email = ?, 
        plan_name = ?, 
        start_date = ?, 
        end_date = ?,
        monthly_cost =?, 
        status = ?
    WHERE subscription_id = ?
  `;

  db.query(
    sql,
    [
      user_email,
      plan_name,
      formatDate(start_date),
      formatDate(end_date),
      monthly_cost,
      status,
      id,
    ],
    (err, result) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Subscription not found" });
      }

      res.json({ message: "Subscription updated successfully" });
    }
  );
};


// DELETE subscription
exports.deleteSubscription = (req, res) => {
  const { id } = req.params;

  const sql = "DELETE FROM subscriptions WHERE subscription_id = ?";

  db.query(sql, [id], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Subscription not found" });
    }

    res.json({ message: "Subscription deleted successfully" });
  });
};
