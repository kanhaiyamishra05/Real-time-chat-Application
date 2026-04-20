package com.chatapp.websocket;

import com.chatapp.model.UserStatus;
import com.chatapp.service.UserService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.Map;

@Component
public class WebSocketEventListener {

    private static final Logger log = LoggerFactory.getLogger(WebSocketEventListener.class);

    private final SimpMessagingTemplate messagingTemplate;
    private final UserService userService;

    public WebSocketEventListener(SimpMessagingTemplate messagingTemplate, UserService userService) {
        this.messagingTemplate = messagingTemplate;
        this.userService = userService;
    }

    @EventListener
    public void handleConnect(SessionConnectedEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        if (accessor.getUser() != null) {
            String username = accessor.getUser().getName();
            try {
                userService.updateStatus(username, UserStatus.ONLINE);
                messagingTemplate.convertAndSend("/topic/users/status",
                    Map.of("username", username, "status", "ONLINE"));
                log.info("{} connected", username);
            } catch (Exception ignored) {}
        }
    }

    @EventListener
    public void handleDisconnect(SessionDisconnectEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        if (accessor.getUser() != null) {
            String username = accessor.getUser().getName();
            try {
                userService.updateStatus(username, UserStatus.OFFLINE);
                messagingTemplate.convertAndSend("/topic/users/status",
                    Map.of("username", username, "status", "OFFLINE"));
                log.info("{} disconnected", username);
            } catch (Exception ignored) {}
        }
    }
}
