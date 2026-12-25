CREATE TABLE `request_results` (
	`request_id` text PRIMARY KEY NOT NULL,
	`output` text NOT NULL,
	`metadata` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`request_id`) REFERENCES `agent_requests`(`id`) ON UPDATE no action ON DELETE no action
);
