-- JOIN result 1: submitted INNER JOIN posts with author nicknames.
-- Contact details (phone_number, email, student_id) never appear in public results.
SELECT p.id AS postId, p.title, p.post_type AS postType,
       p.location, p.status, u.id AS authorId, u.nickname,
       p.updated_at AS updatedAt
FROM lost_found_posts AS p
INNER JOIN users AS u ON p.author_id = u.id
ORDER BY p.updated_at DESC, p.id DESC;

-- JOIN result 2: LEFT JOIN keeps members with no posts in the author statistics.
SELECT u.id AS userId, u.nickname,
       COUNT(p.id) AS postCount,
       COALESCE(SUM(p.status = 'OPEN'), 0) AS openCount,
       COALESCE(SUM(p.status = 'RESOLVED'), 0) AS resolvedCount,
       MAX(p.updated_at) AS lastUpdatedAt
FROM users AS u
LEFT JOIN lost_found_posts AS p ON p.author_id = u.id
GROUP BY u.id, u.nickname
ORDER BY postCount DESC, u.id ASC;
