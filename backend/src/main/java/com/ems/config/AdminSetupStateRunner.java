package com.ems.config;

import com.ems.entity.enums.Role;
import com.ems.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Initializes the persistent one-time admin setup gate and closes it for existing admin accounts. */
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class AdminSetupStateRunner implements ApplicationRunner {
    private static final Logger logger = LoggerFactory.getLogger(AdminSetupStateRunner.class);
    private static final String SETUP_KEY = "INITIAL_ADMIN";

    private final JdbcTemplate jdbcTemplate;
    private final UserRepository userRepository;
    private final TransactionTemplate transactionTemplate;

    public AdminSetupStateRunner(
            JdbcTemplate jdbcTemplate,
            UserRepository userRepository,
            PlatformTransactionManager transactionManager
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.userRepository = userRepository;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Override
    public void run(ApplicationArguments args) {
        jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS eventora_setup_state ("
                + "setup_key VARCHAR(64) PRIMARY KEY, completed BOOLEAN NOT NULL DEFAULT FALSE, completed_at TIMESTAMP NULL)");
        try {
            jdbcTemplate.update("INSERT INTO eventora_setup_state (setup_key, completed) VALUES (?, FALSE)", SETUP_KEY);
        } catch (DuplicateKeyException alreadyInitialized) {
            // Setup state already exists; preserve its completed flag.
        }

        transactionTemplate.executeWithoutResult(status -> {
            Boolean completed = jdbcTemplate.queryForObject(
                    "SELECT completed FROM eventora_setup_state WHERE setup_key = ? FOR UPDATE",
                    Boolean.class,
                    SETUP_KEY
            );
            if (!Boolean.TRUE.equals(completed) && userRepository.countByRole(Role.ADMIN) > 0) {
                jdbcTemplate.update(
                        "UPDATE eventora_setup_state SET completed = TRUE, completed_at = CURRENT_TIMESTAMP WHERE setup_key = ?",
                        SETUP_KEY
                );
                logger.info("Admin account setup is closed because an ADMIN account already exists.");
            }
        });
    }
}
