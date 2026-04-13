#!/bin/bash
kill $(lsof -t -i:3333 -i:3334 -i:5173) 2>/dev/null && echo 'Stopped'
