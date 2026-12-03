package com.ems.service.impl;

import com.ems.dto.auth.AuthResponse;
import com.ems.dto.auth.LoginRequest;
import com.ems.dto.auth.RegisterRequest;
import com.ems.entity.User;
import com.ems.entity.enums.Role;
import com.ems.exception.BadRequestException;
import com.ems.repository.UserRepository;
import com.ems.security.JwtUtil;
import com.ems.service.AuthService;
import java.util.Map;
import java.util.Locale;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final JdbcTemplate jdbcTemplate;
    private final TransactionTemplate transactionTemplate;
    private static final String ADMIN_SETUP_KEY = "INITIAL_ADMIN";

    public AuthServiceImpl(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil,
                           JdbcTemplate jdbcTemplate, PlatformTransactionManager transactionManager) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.jdbcTemplate = jdbcTemplate;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Override
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail().trim().toLowerCase())) {
            throw new BadRequestException("Email is already registered");
        }

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(request.getEmail().trim().toLowerCase());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.USER);
        User savedUser = userRepository.save(user);
        return buildAuthResponse(savedUser);
    }

    @Override
    public AuthResponse registerAdmin(RegisterRequest request) {
        AuthResponse response = transactionTemplate.execute(status -> {
            Boolean completed = lockAndReadAdminSetupState();
            if (Boolean.TRUE.equals(completed)) return null;
            if (userRepository.countByRole(Role.ADMIN) > 0) {
                markAdminSetupComplete();
                return null;
            }

            String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
            if (userRepository.existsByEmail(email)) {
                throw new BadRequestException("Email is already registered");
            }
            User admin = new User();
            admin.setName(request.getName().trim());
            admin.setEmail(email);
            admin.setPassword(passwordEncoder.encode(request.getPassword()));
            admin.setRole(Role.ADMIN);
            User savedAdmin = userRepository.save(admin);
            markAdminSetupComplete();
            return buildAuthResponse(savedAdmin);
        });

        if (response == null) {
            throw new BadRequestException("Admin account setup has already been completed");
        }
        return response;
    }

    @Override
    public boolean isAdminSetupAvailable() {
        return Boolean.TRUE.equals(transactionTemplate.execute(status -> {
            Boolean completed = lockAndReadAdminSetupState();
            if (Boolean.TRUE.equals(completed)) return false;
            if (userRepository.countByRole(Role.ADMIN) > 0) {
                markAdminSetupComplete();
                return false;
            }
            return true;
        }));
    }

    private Boolean lockAndReadAdminSetupState() {
        return jdbcTemplate.queryForObject(
                "SELECT completed FROM eventora_setup_state WHERE setup_key = ? FOR UPDATE",
                Boolean.class,
                ADMIN_SETUP_KEY
        );
    }

    private void markAdminSetupComplete() {
        jdbcTemplate.update(
                "UPDATE eventora_setup_state SET completed = TRUE, completed_at = CURRENT_TIMESTAMP WHERE setup_key = ?",
                ADMIN_SETUP_KEY
        );
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        User user = authenticate(request);
        if (user.getRole() != Role.USER) {
            throw new BadRequestException("This is an administrator account. Please use Admin Login.");
        }
        return buildAuthResponse(user);
    }

    @Override
    public AuthResponse loginAdmin(LoginRequest request) {
        User user = authenticate(request);
        if (user.getRole() != Role.ADMIN) {
            throw new BadRequestException("You do not have administrator access.");
        }
        return buildAuthResponse(user);
    }

    private User authenticate(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail().trim().toLowerCase())
                .orElseThrow(() -> new BadRequestException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BadRequestException("Invalid email or password");
        }

        return user;
    }

    private AuthResponse buildAuthResponse(User user) {
        UserDetails userDetails = org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password(user.getPassword())
                .authorities(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
                .build();

        String token = jwtUtil.generateToken(
                userDetails,
                Map.of(
                        "userId", user.getId(),
                        "role", user.getRole().name(),
                        "name", user.getName()
                )
        );

        AuthResponse response = new AuthResponse();
        response.setToken(token);
        response.setUserId(user.getId());
        response.setName(user.getName());
        response.setEmail(user.getEmail());
        response.setRole(user.getRole());
        return response;
    }
}
