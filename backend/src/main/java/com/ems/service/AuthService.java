package com.ems.service;

import com.ems.dto.auth.AuthResponse;
import com.ems.dto.auth.LoginRequest;
import com.ems.dto.auth.RegisterRequest;

public interface AuthService {
    AuthResponse register(RegisterRequest request);
    AuthResponse registerAdmin(RegisterRequest request);
    boolean isAdminSetupAvailable();
    AuthResponse login(LoginRequest request);
    AuthResponse loginAdmin(LoginRequest request);
}
